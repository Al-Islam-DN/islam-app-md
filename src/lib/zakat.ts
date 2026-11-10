export const zakatDue = (assets: number, debts: number, nisab: number) => {
  const net = Math.max(0, assets - debts);
  return net >= nisab && net > 0 ? Math.round(net * 2.5) / 100 : 0;
};
