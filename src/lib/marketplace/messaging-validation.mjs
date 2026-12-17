const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readText(value) {
  return typeof value === 'string' ? value : '';
}

function validationResult(values, errors) {
  return { values: Object.keys(errors).length === 0 ? values : null, errors };
}

export function validateConversationContextInput(input = {}) {
  const rawProposalId = readText(input.proposalId).trim();
  const rawGigOrderId = readText(input.gigOrderId).trim();
  const hasProposal = rawProposalId.length > 0;
  const hasOrder = rawGigOrderId.length > 0;
  const errors = {};

  if (hasProposal === hasOrder) {
    errors.context = 'Choose exactly one proposal or service order conversation.';
  }
  if (hasProposal && !UUID_PATTERN.test(rawProposalId)) {
    errors.proposalId = 'Choose a valid proposal.';
  }
  if (hasOrder && !UUID_PATTERN.test(rawGigOrderId)) {
    errors.gigOrderId = 'Choose a valid service order.';
  }

  return validationResult({
    proposalId: hasProposal ? rawProposalId : null,
    gigOrderId: hasOrder ? rawGigOrderId : null,
  }, errors);
}

export function validateMessageInput(input = {}) {
  const body = readText(input.body).trim();
  const errors = {};

  if (body.length < 1 || body.length > 4000) {
    errors.body = 'Write a message between 1 and 4,000 characters.';
  }

  return validationResult({ body }, errors);
}
