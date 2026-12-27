export interface DonationSelection {
  amount: number;
  frequency: "One time" | "Monthly" | "Yearly";
}
export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254;
}
export function validAmount(value: string) {
  return (
    /^\d+(?:\.\d{1,2})?$/.test(value) &&
    Number(value) >= 5 &&
    Number(value) <= 1000
  );
}
