const errBox = document.getElementById('error');
const emailInput = document.getElementById('email');
const pwInput = document.getElementById('password');

document.getElementById('pwToggle').addEventListener('click', function () {
  const show = pwInput.type === 'password';
  pwInput.type = show ? 'text' : 'password';
  this.innerHTML = iconSvg(show ? 'eye-off' : 'eye');
});

document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  errBox.classList.remove('show');
  try {
    const { data } = await api.post('/auth/login', {
      email: emailInput.value,
      password: pwInput.value,
    });
    saveLogin(data);
    location.href = data.user.role === 'admin' ? '/admin.html' : '/dashboard.html';
  } catch (err) {
    errBox.innerHTML = iconSvg('alert-circle') + `<span>${esc(errMsg(err))}</span>`;
    errBox.classList.add('show');
  }
});
