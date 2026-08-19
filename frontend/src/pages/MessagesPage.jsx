import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Card,
  CardContent,
  Input,
  Textarea,
} from '@/components/ui';
import { IconArrowRight, IconMessage } from '@/components/icons/Icons';
import { messagesApi } from '@/api/messages';
import { ROUTES } from '@/constants/routes';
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

function MessagesSkeleton() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-4 px-4 py-6" aria-busy="true">
      <div className="h-6 w-40 rounded bg-purple-100" />
      <div className="h-20 rounded-2xl bg-purple-100" />
      <div className="h-[480px] rounded-2xl bg-pink-50" />
    </div>
  );
}

export default function MessagesPage() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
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
        c.id === partnerId ? { ...c, ...preview } : c,
      );

      return updated.sort(
        (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0),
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
        } else if (
          list.length > 0
          && !selectedChatId
          && typeof window !== 'undefined'
          && window.matchMedia('(min-width: 768px)').matches
        ) {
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
      prev.map((c) => (c.id === selectedChatId ? { ...c, unreadCount: 0 } : c)),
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
        prev.map((c) => (c.id === userId ? { ...c, isOnline: true, lastActive: 'En ligne' } : c)),
      );
    };

    const onUserOffline = ({ userId }) => {
      setConversations((prev) =>
        prev.map((c) => (c.id === userId ? { ...c, isOnline: false, lastActive: 'Hors ligne' } : c)),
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
    || c.username.toLowerCase().includes(searchTerm.toLowerCase()),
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

  const initials = (name) => name.split(' ').map((n) => n[0]).join('').slice(0, 2);

  if (loading) {
    return (
      <AppLayout>
        <MessagesSkeleton />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 pb-24 md:pb-8">
        <button
          type="button"
          onClick={() => navigate(ROUTES.DASHBOARD)}
          className="w-fit text-sm font-medium text-purple-600 hover:text-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        >
          <span className="sm:hidden">← Retour</span>
          <span className="hidden sm:inline">← Retour au dashboard</span>
        </button>

        <header className="rounded-2xl border border-purple-100 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-sm">
          <p className="text-xs text-gray-500">Conversations</p>
          <h1 className="text-xl font-bold">
            <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
              Messages
            </span>
          </h1>
        </header>

        {error && (
          <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
        )}

        <Card className="overflow-hidden rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
          <CardContent className="flex h-[min(72vh,640px)] min-h-[420px] flex-col p-0 md:flex-row">
            <aside className={`flex w-full flex-col border-purple-50 md:w-[38%] md:border-r ${
              selectedChatId ? 'hidden md:flex' : 'flex'
            }`}
            >
              <div className="border-b border-purple-50 p-3">
                <Input
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border-purple-100 text-sm focus:border-purple-300"
                />
              </div>

              <div className="flex-1 overflow-y-auto">
                {filteredConversations.length === 0 ? (
                  <div className="px-4 py-10 text-center">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100">
                      <IconMessage className="h-6 w-6 text-purple-600" aria-hidden />
                    </div>
                    <p className="text-sm font-medium text-gray-800">Aucune conversation</p>
                    <p className="mt-1 text-xs text-gray-500">Faites un match pour discuter</p>
                    <Button size="sm" className="mt-4" onClick={() => navigate(ROUTES.LIKES)}>
                      Voir mes matchs
                    </Button>
                  </div>
                ) : (
                  <ul>
                    {filteredConversations.map((conversation) => {
                      const isActive = selectedChatId === conversation.id;
                      return (
                        <li key={conversation.id} className="border-b border-purple-50 last:border-0">
                          <button
                            type="button"
                            onClick={() => setSelectedChatId(conversation.id)}
                            className={`flex w-full items-center gap-3 px-3 py-3 text-left transition-colors ${
                              isActive ? 'bg-purple-50/80' : 'hover:bg-purple-50/50'
                            }`}
                          >
                            <div className="relative shrink-0">
                              <Avatar className="h-11 w-11 border border-purple-100">
                                {conversation.photoUrl && (
                                  <AvatarImage src={conversation.photoUrl} alt="" />
                                )}
                                <AvatarFallback className="text-xs font-medium">
                                  {initials(conversation.displayName)}
                                </AvatarFallback>
                              </Avatar>
                              {conversation.isOnline && (
                                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" aria-hidden />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-sm font-medium text-gray-800">
                                  {conversation.displayName}
                                </p>
                                <span className="shrink-0 text-[10px] text-gray-400">
                                  {formatMessageTime(conversation.lastMessageAt)}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-xs text-gray-500">
                                  {conversation.lastMessage || 'Nouveau match — dites bonjour !'}
                                </p>
                                {conversation.unreadCount > 0 && (
                                  <span className="shrink-0 rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                    {conversation.unreadCount > 9 ? '9+' : conversation.unreadCount}
                                  </span>
                                )}
                              </div>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </aside>

            <section className={`flex min-w-0 flex-1 flex-col ${
              selectedChatId ? 'flex' : 'hidden md:flex'
            }`}
            >
              {selectedConversation ? (
                <>
                  <div className="flex items-center gap-3 border-b border-purple-50 px-3 py-3">
                    <button
                      type="button"
                      onClick={() => setSelectedChatId(null)}
                      className="text-sm font-medium text-purple-600 md:hidden"
                    >
                      ←
                    </button>
                    <Avatar className="h-9 w-9 border border-purple-100">
                      {selectedConversation.photoUrl && (
                        <AvatarImage src={selectedConversation.photoUrl} alt="" />
                      )}
                      <AvatarFallback className="text-xs font-medium">
                        {initials(selectedConversation.displayName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-800">
                        {selectedConversation.displayName}
                      </p>
                      <p className="text-xs text-gray-500">{selectedConversation.lastActive}</p>
                    </div>
                  </div>

                  <div className="flex-1 space-y-3 overflow-y-auto bg-gradient-to-b from-purple-50/30 to-transparent p-4">
                    {threadLoading && (
                      <p className="text-center text-sm text-gray-500">Chargement...</p>
                    )}
                    {!threadLoading && messages.length === 0 && (
                      <p className="text-center text-sm text-gray-500">
                        Envoyez le premier message à {selectedConversation.displayName}
                      </p>
                    )}
                    {messages.map((message) => {
                      const isMe = message.senderId === user?.id;
                      return (
                        <div key={message.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2 sm:max-w-[75%] ${
                              isMe
                                ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white'
                                : 'border border-purple-100 bg-white text-gray-800 shadow-sm'
                            }`}
                          >
                            <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                            <p className={`mt-1 text-[10px] ${isMe ? 'text-pink-100' : 'text-gray-400'}`}>
                              {formatMessageTime(message.createdAt)}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </div>

                  <div className="border-t border-purple-50 bg-white/90 p-3">
                    <div className="flex items-end gap-2">
                      <Textarea
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder="Votre message..."
                        className="max-h-28 min-h-[40px] flex-1 resize-none border-purple-100 text-sm focus:border-purple-300"
                        rows={1}
                      />
                      <Button
                        onClick={handleSendMessage}
                        disabled={!newMessage.trim()}
                        size="sm"
                        className="h-10 w-10 shrink-0 rounded-full p-0"
                        aria-label="Envoyer"
                      >
                        <IconArrowRight className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100">
                    <IconMessage className="h-6 w-6 text-purple-600" aria-hidden />
                  </div>
                  <p className="text-sm font-medium text-gray-800">Sélectionnez une conversation</p>
                  <p className="mt-1 text-xs text-gray-500">Choisissez un match pour commencer à discuter</p>
                </div>
              )}
            </section>
          </CardContent>
        </Card>
      </main>
    </AppLayout>
  );
}
