export const isAntarJemput = (order) => order?.metode_pengantaran === 'Antar-Jemput';

export const labelStatus = (status, order) =>
  status === 'Diambil' && isAntarJemput(order) ? 'Diantar' : status;

export const labelSiap = (order) => (isAntarJemput(order) ? 'Siap Diantar' : 'Siap Diambil');
export const labelAksiAkhir = (order) => (isAntarJemput(order) ? 'Catat Diantar' : 'Catat Diambil');