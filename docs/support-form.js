const support = document.querySelector('#support-form');
const message = document.querySelector('#support-message');
const supportStatus = document.querySelector('#support-status');
const sendSupport = support.querySelector('button[type="submit"]');
message.addEventListener('input', () => message.setCustomValidity(''));
support.addEventListener('submit', async event => {
  event.preventDefault();
  if (sendSupport.disabled) return;
  const fields = new FormData(support);
  const details = fields.get('message').trim();
  if (!details) {
    message.setCustomValidity('Γράψε ένα μήνυμα για την υποστήριξη.');
    message.reportValidity();
    return;
  }
  sendSupport.disabled = true;
  supportStatus.textContent = 'Αποστολή…';
  try {
    const response = await fetch(support.action, { method: 'POST', body: new URLSearchParams(fields) });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error);
    support.reset();
    supportStatus.textContent = 'Το μήνυμά σου στάλθηκε.';
  } catch (error) {
    supportStatus.textContent = error.message && error.name === 'Error'
      ? error.message
      : 'Η αποστολή απέτυχε. Δοκίμασε ξανά.';
  } finally {
    sendSupport.disabled = false;
  }
});
