// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { expect, it } from 'vitest';

import nextConfig from '../next.config';

it('the image optimizer stays off: no screen uses next/image', () => {
  expect(nextConfig.images?.unoptimized).toBe(true);
});
