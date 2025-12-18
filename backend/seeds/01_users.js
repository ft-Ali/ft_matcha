exports.seed = async function(knex) {
  // Deletes ALL existing entries and inserts sample users
  await knex('users').del();
  await knex('users').insert([
    { name: 'Alice', age: 25 },
    { name: 'Bob', age: 30 }
  ]);
};
