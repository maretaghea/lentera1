(function () {
  const status = document.getElementById('adminStatus');
  const table = document.getElementById('usersTable');
  const refreshButton = document.getElementById('refreshUsers');

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle('error', Boolean(isError));
  }

  function accountIsActive(user) {
    return user.roleActive !== false &&
      (!user.bannedUntil || Date.parse(user.bannedUntil) <= Date.now());
  }

  function createButton(label, className, handler) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn' + (className ? ' ' + className : '');
    button.textContent = label;
    button.addEventListener('click', handler);
    return button;
  }

  async function loadUsers() {
    refreshButton.disabled = true;
    setStatus('Memuat daftar akun...', false);
    try {
      const result = await SIP_AUTH.adminRequest({ action: 'list_users' });
      renderUsers(result.users || []);
      setStatus((result.users || []).length + ' akun dimuat.', false);
    } catch (error) {
      setStatus(error.message, true);
      table.replaceChildren();
      const row = table.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 5;
      cell.textContent = 'Daftar akun tidak dapat dimuat.';
    } finally {
      refreshButton.disabled = false;
    }
  }

  function renderUsers(users) {
    table.replaceChildren();
    if (!users.length) {
      const row = table.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 5;
      cell.textContent = 'Belum ada akun.';
      return;
    }

    users.sort((a, b) => String(a.email).localeCompare(String(b.email)));
    const currentUserId = window.SIP_CURRENT_USER_ID;

    users.forEach(user => {
      const row = table.insertRow();
      const emailCell = row.insertCell();
      emailCell.textContent = user.email || '(tanpa email)';

      const roleCell = row.insertCell();
      const roleSelect = document.createElement('select');
      [
        ['user', 'User'],
        ['admin', 'Admin']
      ].forEach(([value, label]) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = label;
        roleSelect.appendChild(option);
      });
      roleSelect.value = user.role === 'admin' ? 'admin' : 'user';
      roleSelect.disabled = user.id === currentUserId;
      roleCell.appendChild(roleSelect);

      const active = accountIsActive(user);
      const statusCell = row.insertCell();
      statusCell.textContent = active ? 'Aktif' : 'Dinonaktifkan';

      const lastSignInCell = row.insertCell();
      lastSignInCell.textContent = user.lastSignInAt
        ? new Date(user.lastSignInAt).toLocaleString('id-ID')
        : 'Belum pernah';

      const actionCell = row.insertCell();
      actionCell.className = 'action-cell';
      const actions = document.createElement('div');
      actions.className = 'admin-actions';

      const self = user.id === currentUserId;
      const saveRoleButton = createButton('Simpan role', '', async () => {
        saveRoleButton.disabled = true;
        try {
          await SIP_AUTH.adminRequest({
            action: 'set_role',
            userId: user.id,
            role: roleSelect.value
          });
          setStatus('Role ' + user.email + ' berhasil diperbarui.', false);
          await loadUsers();
        } catch (error) {
          setStatus(error.message, true);
          saveRoleButton.disabled = false;
        }
      });
      saveRoleButton.disabled = self;
      actions.appendChild(saveRoleButton);

      const activeButton = createButton(active ? 'Nonaktifkan' : 'Aktifkan', '', async () => {
        const actionText = active ? 'menonaktifkan' : 'mengaktifkan';
        if (!window.confirm('Yakin ingin ' + actionText + ' akun ' + user.email + '?')) return;
        activeButton.disabled = true;
        try {
          await SIP_AUTH.adminRequest({
            action: 'set_active',
            userId: user.id,
            active: !active
          });
          setStatus('Status akun ' + user.email + ' diperbarui.', false);
          await loadUsers();
        } catch (error) {
          setStatus(error.message, true);
          activeButton.disabled = false;
        }
      });
      activeButton.disabled = self;
      actions.appendChild(activeButton);

      const deleteButton = createButton('Hapus permanen', 'danger', async () => {
        if (!window.confirm(
          'Penghapusan akun bersifat permanen dan tidak dapat dibatalkan. Lanjutkan?'
        )) return;
        const confirmationEmail = window.prompt(
          'Ketik alamat email berikut untuk mengonfirmasi penghapusan:\n' + user.email
        );
        if (confirmationEmail === null) return;
        deleteButton.disabled = true;
        try {
          await SIP_AUTH.adminRequest({
            action: 'delete_user',
            userId: user.id,
            confirmationEmail: confirmationEmail
          });
          setStatus('Akun berhasil dihapus secara permanen.', false);
          await loadUsers();
        } catch (error) {
          setStatus(error.message, true);
          deleteButton.disabled = false;
        }
      });
      deleteButton.disabled = self;
      actions.appendChild(deleteButton);
      actionCell.appendChild(actions);
    });
  }

  async function initialize() {
    try {
      const authenticated = await SIP_AUTH.requireSession();
      if (!authenticated) {
        window.location.replace('login.html?next=admin.html');
        return;
      }

      const user = await SIP_AUTH.getCurrentUser();
      window.SIP_CURRENT_USER_ID = user.id;
      await SIP_AUTH.requireRole('admin');
      await loadUsers();
    } catch (error) {
      setStatus(error.message || 'Akses administrator tidak tersedia.', true);
      table.replaceChildren();
      const row = table.insertRow();
      const cell = row.insertCell();
      cell.colSpan = 5;
      cell.textContent = 'Halaman ini hanya dapat digunakan oleh admin.';
    }
  }

  refreshButton.addEventListener('click', loadUsers);
  document.getElementById('adminLogout').addEventListener('click', async () => {
    try {
      await SIP_AUTH.logout();
      window.location.replace('login.html');
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  initialize();
})();
