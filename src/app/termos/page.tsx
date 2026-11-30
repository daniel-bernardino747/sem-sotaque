// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Documento, tituloDoDocumento } from '../_publica/documento';
import { VIEWPORT_CLARO } from '../_visual/viewport';

export const generateMetadata = () => tituloDoDocumento('termos');
export const viewport = VIEWPORT_CLARO;

export default function Termos() {
  return Documento({ nome: 'termos' });
}
