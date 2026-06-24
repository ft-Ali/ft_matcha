import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/layout/PageHeader';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Textarea,
} from '@/components/ui';
import { messagesApi } from '@/api/messages';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';

function formatMessageTime(dateStr) {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return 'Hier';
  return date.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

function photoSrc(url) {
  if (!url) return undefined;
  return url.startsWith('http') ? url : url;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [searchParams] = useSearchParams();

  const [conversations, setConversations] = useState([]);
  const [selectedChatId, setSelectedChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const loadConversations = useCallback(async () => {
    const { conversations: list } = await messagesApi.getConversations();
    setConversations(list);
    return list;
  }, []);

  const updateConversationPreview = useCallback((message, partnerId) => {
    setConversations((prev) => {
      const existing = prev.find((c) => c.id === partnerId);
      const isIncoming = message.receiverId === user?.id;
      const preview = {
        lastMessage: message.content,
        lastMessageAt: message.createdAt,
        unreadCount: isIncoming && selectedChatId !== partnerId
          ? (existing?.unreadCount || 0) + 1
          : existing?.unreadCount || 0,
      };

      const updated = prev.map((c) =>
        c.id === partnerId ? { ...c, ...preview } : c
      );

      return updated.sort(
        (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0)
      );
    });
  }, [user?.id, selectedChatId]);

  const appendMessage = useCallback((message) => {
    setMessages((prev) => {
      if (prev.some((m) => m.id === message.id)) return prev;
      return [...prev, message];
    });

    const partnerId = message.senderId === user?.id ? message.receiverId : message.senderId;
    updateConversationPreview(message, partnerId);
  }, [user?.id, updateConversationPreview]);

  useEffect(() => {
    loadConversations()
      .then((list) => {
        const withParam = Number(searchParams.get('with'));
        if (withParam && list.some((c) => c.id === withParam)) {
          setSelectedChatId(withParam);
        } else if (list.length > 0 && !selectedChatId) {
          setSelectedChatId(list[0].id);
        }
      })
      .catch((err) => setError(err.message || 'Impossible de charger les conversations'))
      .finally(() => setLoading(false));
  }, [loadConversations, searchParams]);

  useEffect(() => {
    if (!selectedChatId) {
      setMessages([]);
      return undefined;
    }

    let cancelled = false;
    setThreadLoading(true);
    setError('');

    messagesApi.getThread(selectedChatId)
      .then(({ messages: thread }) => {
        if (!cancelled) setMessages(thread);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Impossible de charger la conversation');
      })
      .finally(() => {
        if (!cancelled) setThreadLoading(false);
      });

    messagesApi.markRead(selectedChatId).catch(() => {});
    socket?.emit('message:read', { senderId: selectedChatId });

    setConversations((prev) =>
      prev.map((c) => (c.id === selectedChatId ? { ...c, unreadCount: 0 } : c))
    );

    return () => { cancelled = true; };
  }, [selectedChatId, socket]);

  useEffect(() => {
    if (!socket || !user) return undefined;

    const onNewMessage = ({ message }) => {
      const partnerId = message.senderId === user.id ? message.receiverId : message.senderId;
      if (partnerId === selectedChatId) {
        appendMessage(message);
        if (message.senderId !== user.id) {
          messagesApi.markRead(partnerId).catch(() => {});
          socket.emit('message:read', { senderId: partnerId });
        }
      } else {
        updateConversationPreview(message, partnerId);
      }
    };

    const onUserOnline = ({ userId }) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === userId ? { ...c, isOnline: true, lastActive: 'En ligne' } : c))
      );
    };

    const onUserOffline = ({ userId }) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === userId ? { ...c, isOnline: false, lastActive: 'Hors ligne' } : c))
      );
    };

    socket.on('message:new', onNewMessage);
    socket.on('user:online', onUserOnline);
    socket.on('user:offline', onUserOffline);

    return () => {
      socket.off('message:new', onNewMessage);
      socket.off('user:online', onUserOnline);
      socket.off('user:offline', onUserOffline);
    };
  }, [socket, user, selectedChatId, appendMessage, updateConversationPreview]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectedConversation = conversations.find((c) => c.id === selectedChatId);
  const filteredConversations = conversations.filter((c) =>
    c.displayName.toLowerCase().includes(searchTerm.toLowerCase())
    || c.username.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleSendMessage = async () => {
    const content = newMessage.trim();
    if (!content || !selectedChatId) return;

    setNewMessage('');

    if (socket?.connected) {
      socket.emit('message:send', { receiverId: selectedChatId, content }, (res) => {
        if (!res?.ok) {
          messagesApi.send(selectedChatId, content)
            .then(({ message }) => appendMessage(message))
            .catch((err) => setError(err.message));
        }
      });
      return;
    }

    try {
      const { message } = await messagesApi.send(selectedChatId, content);
      appendMessage(message);
    } catch (err) {
      setError(err.message || 'Impossible d\'envoyer le message');
    }
  };

  const handleKeyPress = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="Messages"
        subtitle="Discutez avec vos matchs"
        backLabel="← Retour"
        maxWidth="max-w-7xl"
      />

      <div className="mx-auto max-w-7xl px-4 py-6">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <div className="grid h-[calc(100vh-200px)] gap-6 lg:grid-cols-3">
          <Card className="overflow-hidden border-purple-100 bg-white/60 backdrop-blur-sm lg:col-span-1">
            <CardContent className="flex h-full flex-col p-0">
              <div className="border-b border-purple-100 p-4">
                <Input
                  placeholder="Rechercher une conversation..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border-purple-200 focus:border-purple-500"
                />
              </div>

              <div className="flex-1 overflow-y-auto">
                {loading && (
                  <p className="p-4 text-center text-sm text-gray-500">Chargement...</p>
                )}
                {!loading && filteredConversations.length === 0 && (
                  <p className="p-4 text-center text-sm text-gray-500">
                    Aucune conversation. Faites un match pour discuter !
                  </p>
                )}
                {filteredConversations.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => setSelectedChatId(conversation.id)}
                    className={`w-full border-b border-purple-50 p-4 text-left transition-colors hover:bg-purple-50 ${
                      selectedChatId === conversation.id ? 'bg-gradient-to-r from-pink-50 to-purple-50' : ''
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="relative">
                        <Avatar className="h-12 w-12 border-2 border-purple-200">
                          <AvatarImage src={photoSrc(conversation.photoUrl)} alt={conversation.displayName} />
                          <AvatarFallback>
                            {conversation.displayName
                              .split(' ')
                              .map((n) => n[0])
                              .join('')}
                          </AvatarFallback>
                        </Avatar>
                        {conversation.isOnline && (
                          <div className="absolute -bottom-1 -right-1 h-4 w-4 rounded-full border-2 border-white bg-green-500" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex items-center justify-between">
                          <h3 className="truncate font-semibold text-gray-800">{conversation.displayName}</h3>
                          <span className="text-xs text-gray-500">
                            {formatMessageTime(conversation.lastMessageAt)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="truncate text-sm text-gray-600">
                            {conversation.lastMessage || 'Nouveau match — dites bonjour !'}
                          </p>
                          {conversation.unreadCount > 0 && (
                            <Badge className="ml-2 bg-red-500 text-xs text-white">
                              {conversation.unreadCount}
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-purple-100 bg-white/60 backdrop-blur-sm lg:col-span-2">
            <CardContent className="flex h-full flex-col p-0">
              {selectedConversation ? (
                <>
                  <div className="border-b border-purple-100 bg-gradient-to-r from-pink-50 to-purple-50 p-4">
                    <div className="flex items-center space-x-3">
                      <Avatar className="h-10 w-10 border-2 border-purple-200">
                        <AvatarImage
                          src={photoSrc(selectedConversation.photoUrl)}
                          alt={selectedConversation.displayName}
                        />
                        <AvatarFallback>
                          {selectedConversation.displayName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold text-gray-800">{selectedConversation.displayName}</h3>
                        <p className="text-sm text-gray-600">{selectedConversation.lastActive}</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 space-y-4 overflow-y-auto p-4">
                    {threadLoading && (
                      <p className="text-center text-sm text-gray-500">Chargement des messages...</p>
                    )}
                    {!threadLoading && messages.length === 0 && (
                      <p className="text-center text-sm text-gray-500">
                        Envoyez le premier message à {selectedConversation.displayName} !
                      </p>
                    )}
                    {messages.map((message) => {
                      const isMe = message.senderId === user?.id;
                      return (
                        <div key={message.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-xs rounded-2xl px-4 py-2 lg:max-w-md ${
                              isMe
                                ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white'
                                : 'border border-purple-100 bg-white text-gray-800'
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                            <p className={`mt-1 text-xs ${isMe ? 'text-pink-100' : 'text-gray-500'}`}>
                              {formatMessageTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="border-t border-purple-100 bg-white/80 p-4">
                    <div className="flex space-x-3">
                      <Textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Tapez votre message..."
                        className="max-h-[120px] min-h-[40px] flex-1 resize-none border-purple-200 focus:border-purple-500"
                        rows={1}
                      />
                      <Button onClick={handleSendMessage} disabled={!newMessage.trim()} className="px-6">
                        📤
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center justify-center">
                  <div className="text-center">
                    <div className="mb-4 text-6xl">💬</div>
                    <h3 className="mb-2 text-xl font-semibold text-gray-800">Sélectionnez une conversation</h3>
                    <p className="text-gray-600">Choisissez un match pour commencer à discuter</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
