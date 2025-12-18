exports.seed = async function(knex) {
  // Deletes ALL existing entries and inserts sample account_member entries
  await knex('account_member').del();
  await knex('account_member').insert([
    { name: 'Charlie', age: 28 },
    { name: 'Dana', age: 22 }
  ]);
};
