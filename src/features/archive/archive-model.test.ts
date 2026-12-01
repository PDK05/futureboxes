import { answerChip, detailAnswer, previewText } from './archive-model';

describe('answerChip', () => {
  it('Có/Không cho Cảm xúc và Mục tiêu', () => {
    expect(answerChip('goal', true)).toEqual({ text: 'Có', spoken: 'Có' });
    expect(answerChip('emotion', false)).toEqual({ text: 'Không', spoken: 'Không' });
  });
  it('Quyết định hiện "4/5" và đọc "4 trên 5"', () => {
    expect(answerChip('decision', 4)).toEqual({ text: '4/5', spoken: '4 trên 5' });
  });
  it('Kỷ niệm và thiếu câu trả lời không có nhãn', () => {
    expect(answerChip('memory', null)).toBeNull();
    expect(answerChip('goal', null)).toBeNull();
    expect(answerChip('decision', undefined)).toBeNull();
  });
});

describe('previewText', () => {
  it('bỏ khoảng trắng và xuống dòng đầu, gộp xuống dòng giữa', () => {
    expect(previewText('\n\n  Xin chào\nbạn  ')).toBe('Xin chào bạn');
  });
  it('rỗng khi chỉ có khoảng trắng', () => {
    expect(previewText('  \n ')).toBe('');
  });
});

describe('detailAnswer', () => {
  it('Kỷ niệm không có khối tự đánh giá', () => {
    expect(detailAnswer('memory', null)).toBeNull();
  });
  it('Có/Không', () => {
    expect(detailAnswer('goal', true)).toMatchObject({ kind: 'yesno', text: 'Câu trả lời: Có' });
    expect(detailAnswer('emotion', false)).toMatchObject({ kind: 'yesno', text: 'Câu trả lời: Không' });
  });
  it('sao kèm "4/5" và nhãn đọc "4 trên 5 sao"', () => {
    expect(detailAnswer('decision', 4)).toMatchObject({
      kind: 'stars',
      value: 4,
      text: 'Câu trả lời: 4/5',
      spoken: '4 trên 5 sao',
    });
  });
  it('thiếu hoặc sai kiểu (E9): "Chưa có câu trả lời"', () => {
    expect(detailAnswer('goal', null)).toMatchObject({ kind: 'none', text: 'Chưa có câu trả lời' });
    expect(detailAnswer('decision', true)).toMatchObject({ kind: 'none' });
    expect(detailAnswer('goal', 3)).toMatchObject({ kind: 'none' });
  });
});
