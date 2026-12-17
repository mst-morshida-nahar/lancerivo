export function mapJobRecordForInsert(clientId, values) {
  return {
    client_id: clientId,
    title: values.title,
    description: values.description,
    category: values.category,
    budget_type: values.budgetType,
    budget_min: values.budgetMin,
    budget_max: values.budgetMax,
    currency: values.currency,
    workplace: values.workplace,
  };
}

export function mapProposalRecordForInsert(jobId, freelancerId, values) {
  return {
    job_id: jobId,
    freelancer_id: freelancerId,
    cover_letter: values.coverLetter,
    proposed_budget: values.proposedBudget,
    estimated_days: values.estimatedDays,
  };
}
