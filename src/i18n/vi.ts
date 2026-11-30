// Câu chữ giao diện đã duyệt (nguyên văn từ .claude/skills/futureboxes-ui/references/copy.md).
export const vi = {
  appName: 'FutureBoxes',
  launch: {
    preparing: 'Đang chuẩn bị dữ liệu...',
    errorTitle: 'Không thể tải dữ liệu',
    errorMessage: 'Dữ liệu của bạn vẫn được giữ nguyên. Hãy thử lại.',
    retry: 'Thử lại',
    retryA11y: 'Thử lại tải dữ liệu',
    schemaTooNew: 'Dữ liệu trên máy mới hơn phiên bản ứng dụng này. Hãy cập nhật ứng dụng để tiếp tục.',
  },
  home: {
    archive: 'Lưu trữ',
    readyLabel: 'Sẵn sàng mở',
    moreWaiting: (n: number) => `và ${n} hộp khác đang chờ`,
    emptyTitle: 'Tạo hộp thời gian đầu tiên',
    emptyMessage: 'Viết một lời nhắn cho chính bạn trong tương lai.',
    create: 'Tạo hộp',
    errorTitle: 'Không tải được hộp thời gian',
    retry: 'Thử lại',
    loading: 'Đang tải',
    becameReady: 'Một hộp đã sẵn sàng để mở',
    capsuleGone: 'Hộp này không còn tồn tại',
    cardLocked: (type: string, spoken: string) =>
      `Hộp ${type}, đang khóa, còn ${spoken}. Chạm để xem ngày giờ mở.`,
    cardReady: (type: string) => `Hộp ${type}, sẵn sàng mở. Chạm để mở.`,
  },
  lockedSheet: {
    title: (type: string) => `Hộp ${type}`,
    willOpenAt: 'Hộp này sẽ mở vào',
    readyTitle: 'Hộp đã sẵn sàng để mở',
    close: 'Đóng',
    open: 'Mở hộp',
    a11y: (type: string, when: string, spoken: string) =>
      `Hộp ${type}. Hộp này sẽ mở vào ${when}. Còn ${spoken}.`,
    a11yReady: (type: string) => `Hộp ${type}. Hộp đã sẵn sàng để mở.`,
  },
  common: {
    back: 'Quay lại',
  },
  // Màn giữ chỗ tạm cho route chưa làm (không thuộc copy.md, chỉ dùng tới khi F3/F8/F11 xong).
  placeholder: {
    message: 'Màn hình này đang được xây dựng.',
  },
} as const;
