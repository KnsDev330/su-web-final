const errBox = document.getElementById('error');
const nameInput = document.getElementById('fname');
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
    const { data } = await api.post('/auth/register', {
      name: nameInput.value,
      email: emailInput.value,
      password: pwInput.value,
    });
    saveLogin(data);
    location.href = '/dashboard.html';
  } catch (err) {
    errBox.innerHTML = iconSvg('alert-circle') + `<span>${esc(errMsg(err))}</span>`;
    errBox.classList.add('show');
  }
});
