
import { all, one, update } from '../db.mjs';
import { fail, publicUser, checkPassword, signToken, employmentStatus } from '../auth.mjs';
import { str, makeAudit } from '../http-helpers.mjs';

export default async function handle(ctx) {
  const { path, method, body, user } = ctx;

  if (path === '/auth/login' && method === 'POST') {
    const users = await all('users');
    const u = users.find(
      x => x.username.toLowerCase() === str(body.username).toLowerCase()
    );

    // Kiểm tra tài khoản tồn tại
    if (!u) {
      fail(401, 'Sai tên đăng nhập hoặc mật khẩu');
    }

    // Kiểm tra khóa tạm thời do nhập sai mật khẩu
    const blocked =
      u.locked_until && Date.now() < Date.parse(u.locked_until);

    if (blocked) {
      fail(429, 'Đăng nhập sai quá nhiều lần. Vui lòng thử lại sau.');
    }

    // Kiểm tra mật khẩu
    if (!checkPassword(String(body.password || ''), u.password_hash)) {
      const n = Number(u.failed_attempts || 0) + 1;

      await update('users', u.id, {
        failed_attempts: n,
        locked_until: n >= 5
          ? new Date(Date.now() + 15 * 60000).toISOString()
          : null
      });

      fail(401, 'Sai tên đăng nhập hoặc mật khẩu');
    }

    // Kiểm tra tài khoản đã bị khóa
    if (u.is_locked || u.is_active === false) {
      fail(403, 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.');
    }

    // Kiểm tra trạng thái nhân viên
    const employee = u.employee_id
      ? await one('employees', u.employee_id)
      : null;

    if (employee && employmentStatus(employee) === 'resigned') {
      fail(403, 'Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên để được hỗ trợ.');
    }

    // Cập nhật thông tin đăng nhập thành công
    await update('users', u.id, {
      failed_attempts: 0,
      locked_until: null,
      last_login: new Date().toISOString()
    });

    await makeAudit(u, 'login', u.username);

    return {
      access_token: signToken(u),
      user: publicUser(u, await all('employees'))
    };
  }
}
