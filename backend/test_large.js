async function test() {
  try {
    const loginRes = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Owner', password: 'password' })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    
    // Create a large 1MB string
    const largeString = 'A'.repeat(1024 * 1024);
    const base64Image = 'data:image/png;base64,' + largeString;
    
    console.log('Sending large receipt via API...');
    const res = await fetch('http://localhost:3000/api/transaction/send-receipt-wa', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        phone: '6281234567890',
        image: base64Image,
        caption: 'Test'
      })
    });
    
    const text = await res.text();
    console.log('Status:', res.status);
    console.log('Response:', text);
  } catch (err) {
    console.error('Error:', err);
  }
}
test();
