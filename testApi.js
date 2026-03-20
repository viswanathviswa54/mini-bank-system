const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));
(async () => {
  try {
    let res = await fetch('http://localhost:3000/api/accounts', {
      method:'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({name:'TestUser'})
    });
    console.log('POST create', res.status, await res.text());

    res = await fetch('http://localhost:3000/api/accounts/deposit', {
      method:'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({id:1, amount:100})
    });
    console.log('POST deposit', res.status, await res.text());

    res = await fetch('http://localhost:3000/api/accounts/withdraw', {
      method:'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({id:1, amount:50})
    });
    console.log('POST withdraw', res.status, await res.text());

    res = await fetch('http://localhost:3000/api/accounts/1');
    console.log('GET balance', res.status, await res.text());

    res = await fetch('http://localhost:3000/api/accounts');
    console.log('GET all', res.status, await res.text());
  } catch (err) {
    console.error(err);
  }
})();