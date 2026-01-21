export const normalizeStatus = (status) => {
  if (!status) return 'Unknown';
  
  const statusStr = String(status).toLowerCase();
  
  if (statusStr === 'queued' || statusStr === 'pending') return 'Queued';
  if (statusStr === 'processing' || statusStr === 'in_progress') return 'Processing';
  if (statusStr === 'completed' || statusStr === 'success') return 'Completed';
  if (statusStr === 'failed' || statusStr === 'error') return 'Failed';
  if (statusStr === 'paused' || statusStr === 'suspended') return 'Paused';
  if (statusStr === 'cancelled' || statusStr === 'canceled') return 'Cancelled';
  
  return 'Unknown';
};