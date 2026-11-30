import { darkTheme, type Theme } from './themes';

// V1: luôn trả về chủ đề tối (app.json đặt userInterfaceStyle = dark).
// Về sau: đọc lựa chọn của người dùng rồi trả themes[name].
export function useTheme(): Theme {
  return darkTheme;
}
