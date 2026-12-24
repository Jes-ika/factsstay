// Every word the model is told. Frozen files — changes require re-running eval.
export const SIMPLIFY_PROMPT = `Simplify this school notice for a parent who reads simple English. Keep every fact: every amount, date, time, deadline, name, place and rule must stay in the simplified version with the same values. Keep it short and use short sentences. Reply with only the simplified notice.`;

export const REPAIR_PROMPT = (missingList) => `The simplified notice below is missing facts that were in the original. Rewrite the simplified notice so that it also includes these facts, unchanged in value:
${missingList}

Keep the language simple and short. Reply with only the rewritten simplified notice.`;
