export const fieldTypes = {
  text: 'Short text',
  textarea: 'Long text',
  email: 'Email',
  tel: 'Phone number',
  number: 'Number',
  date: 'Date',
  select: 'Dropdown',
  radio: 'Multiple choice',
  checkbox: 'Checkbox',
  file: 'File (legacy)',
};

export const isChoiceField = (type) => type === 'select' || type === 'radio';

export const mandatoryFields = [
  { id: 'fullName', label: 'Full Name', type: 'text', required: true, fixed: true },
  { id: 'email', label: 'Email Address', type: 'email', required: true, fixed: true },
];

export function registrationAvailability(event, used = event.registrationCount ?? 0) {
  if (event.registrationClosed) return 'Registration has been closed by the organizer.';
  if (!event.formPublished) return 'The registration form is still a draft.';
  if (event.status !== 'published') return 'The event is not in Published status.';
  const deadline = new Date(event.registrationDeadline).getTime();
  if (!Number.isFinite(deadline) || deadline <= Date.now()) return 'The registration deadline has passed.';
  if (used >= event.capacity) return 'This event has reached capacity.';
  return '';
}

export const isCustomField = ({ id }) => id !== 'fullName' && id !== 'email';
