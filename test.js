// test.js - Code with intentional issues for bot testing

function calculateTotal(items) {
  var total = 0;  // Issue: var instead of let/const
  
  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }
  
  console.log("Total:", total);  // Issue: console.log in production code
  
  return total;
}

// Security vulnerability: SQL Injection
function getUserData(userId) {
  const query = "SELECT * FROM users WHERE id = " + userId;  // SQL Injection!
  return database.query(query);
}

// Performance issue
function findUser(users, targetId) {
  let found = null;
  for (let i = 0; i < users.length; i++) {
    if (users[i].id === targetId) {
      found = users[i];  // Could use Array.find() instead
    }
  }
  return found;
}
// Missing error handling
async function processPayment(amount) {
  return payment.charge(amount);  // No try-catch block
}

module.exports = { 
  calculateTotal, 
  getUserData, 
  findUser,
  processPayment 
};
// Testing with fixed config
