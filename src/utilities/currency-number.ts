export const currencyNumber = (
  value: number,
  options?: Intl.NumberFormatOptions,
) => {
  const safeValue = Number.isFinite(value) ? value : 0;
  if (
    typeof Intl === "object" &&
    Intl &&
    typeof Intl.NumberFormat === "function"
  ) {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
      ...options,
    }).format(safeValue);
  }

  return `₹${safeValue}`;
};
