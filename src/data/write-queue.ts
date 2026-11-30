/**
 * Hàng đợi ghi tuần tự (D11 trong design/ERD.md).
 *
 * `withTransactionAsync` không độc quyền: truy vấn khác trên cùng kết nối có thể "lọt" vào giữa
 * giao dịch. Mọi thao tác ghi đi qua hàng đợi này nên không bao giờ chạy chồng nhau.
 * Một tác vụ lỗi không làm hỏng các tác vụ sau.
 */
let tail: Promise<unknown> = Promise.resolve();

export function enqueueWrite<T>(task: () => Promise<T>): Promise<T> {
  const result = tail.then(task, task);
  tail = result.catch(() => undefined);
  return result;
}
