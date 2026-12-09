export function orderLessonIssues(values: Record<string, string>): string[] {
  const transmission = values.transmission;
  if (!transmission) return values.lessons?.trim() ? [] : ["Choose the transmission you teach and enter an hourly price."];
  const modes = transmission === "Both" ? ["Manual", "Automatic"] : [transmission];
  return modes.flatMap(mode => {
    const price = values[mode.toLowerCase() + "_hourly_price"]?.trim();
    if (!price) return ["Enter your " + mode.toLowerCase() + " hourly price."];
    return /^\d{1,3}(?:\.\d{1,2})?$/.test(price) && Number(price) > 0 && Number(price) <= 999
      ? [] : ["Enter a valid " + mode.toLowerCase() + " hourly price between £0.01 and £999."];
  });
}
