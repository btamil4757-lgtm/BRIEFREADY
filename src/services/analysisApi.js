const API_BASE = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '')
  .trim()
  .replace(/\/+$/, '');

async function postJson(path, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'Could not connect to the BriefReady backend server. Make sure the backend is running on port 3001.',
    );
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    // Non-JSON response fallback
  }

  if (!response.ok) {
    throw new Error(
      data?.error || `Request failed with status ${response.status}. Please try again.`,
    );
  }

  if (!data?.analysis) {
    throw new Error('Server returned an unexpected response without analysis data.');
  }

  return data.analysis;
}

export function analyzeClientRequest(originalRequest) {
  return postJson('/api/analyze', { originalRequest });
}

export function submitClientResponse({ originalRequest, previousAnalysis, clientResponse }) {
  return postJson('/api/respond', {
    originalRequest,
    previousAnalysis,
    clientResponse,
  });
}
