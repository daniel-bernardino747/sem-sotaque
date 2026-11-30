// Copyright (C) 2026 DB Software Solutions LTDA
// SPDX-License-Identifier: AGPL-3.0-or-later

import { Documento, tituloDoDocumento } from '../_publica/documento';

export const generateMetadata = () => tituloDoDocumento('privacidade');
export default function Privacidade() {
  return <Documento nome="privacidade" />;
}
