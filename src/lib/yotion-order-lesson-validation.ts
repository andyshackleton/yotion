export function orderLessonIssues(values: Record<string, string>): {field:string;message:string}[] {
  const transmission = values.transmission;
  if (!transmission) return values.lessons?.trim() ? [] : [{field:"transmission",message:"Choose manual, automatic or both."}];
  const modes = transmission === "Both" ? ["Manual", "Automatic"] : [transmission];
  return modes.flatMap(mode => {
    const field = mode.toLowerCase() + "_hourly_price";
    const price = values[field]?.trim();
    if (!price) return [{field,message:"Enter your " + mode.toLowerCase() + " hourly price."}];
    return /^\d{1,3}(?:\.\d{1,2})?$/.test(price) && Number(price) > 0 && Number(price) <= 999
      ? [] : [{field,message:"Enter your " + mode.toLowerCase() + " hourly price as an amount between £0.01 and £999."}];
  });
}
