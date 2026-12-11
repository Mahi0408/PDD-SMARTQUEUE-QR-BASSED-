const axios = require('axios');

axios.post('http://localhost:8080/api/v1/auth/send-otp', {
  email: 'test@example.com'
})
.then(res => console.log('SUCCESS:', res.status, res.data))
.catch(err => console.log('ERROR:', err.response ? err.response.status : err.message));
