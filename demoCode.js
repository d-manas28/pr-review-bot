// test.js - Code with intentional issues
function calculateTotal(items) {
  var total = 0;  // Issue: var instead of let/const
  
  for (var i = 0; i < items.length; i++) {
    total = total + items[i].price;
  }
  
  console.log("Total:", total);  // Issue: console.log in production
  return total;
}

// SQL Injection vulnerability
function getUserData(userId) {
  const query = "SELECT * FROM users WHERE id = " + userId;
  return database.query(query);
}

module.exports = { calculateTotal, getUserData };
