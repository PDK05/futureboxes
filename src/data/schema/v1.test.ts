import fs from 'node:fs';
import path from 'node:path';

import { SCHEMA_V1_SQL } from './v1';

describe('SCHEMA_V1_SQL', () => {
  it('khớp từng ký tự với design/erd/schema_v1.sql', () => {
    const file = path.join(__dirname, '..', '..', '..', 'design', 'erd', 'schema_v1.sql');
    const expected = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trimEnd();
    expect(SCHEMA_V1_SQL.trimEnd()).toBe(expected);
  });
});
