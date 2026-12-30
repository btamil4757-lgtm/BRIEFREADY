const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

async function postStreaming(path, payload, onProgress) {
  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: {
        Accept: 'application/x-ndjson',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      'Could not connect to the BriefReady backend server. Make sure the backend is running on port 3001.',
    );
  }

  if (!response.ok) {
    let data = null;
    try {
      data = await response.json();
    } catch {
      // The backend may return a non-JSON proxy error.
    }
    throw new Error(
      data?.error || `Request failed with status ${response.status}. Please try again.`,
    );
  }

  if (!response.body) {
    throw new Error('The backend did not provide an analysis progress stream.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let analysis = null;
  let streamError = '';

  const processLine = (line) => {
    if (!line.trim()) return;
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      throw new Error('The backend returned an invalid progress event.');
    }

    if (event.type === 'progress') onProgress?.(event.stage);
    if (event.type === 'complete') analysis = event.analysis;
    if (event.type === 'error') streamError = event.error || 'Analysis failed.';
  };

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    lines.forEach(processLine);
    if (done) break;
  }
  processLine(buffer);

  if (streamError) throw new Error(streamError);
  if (!analysis) {
    throw new Error('Server finished without returning analysis data.');
  }
  return analysis;
}

export function analyzeClientRequest(originalRequest, onProgress) {
  return postStreaming('/api/analyze/stream', { originalRequest }, onProgress);
}

export function submitClientResponse({
  originalRequest,
  previousAnalysis,
  clientResponse,
  sourceTurns,
  onProgress,
}) {
  return postStreaming(
    '/api/respond/stream',
    { originalRequest, previousAnalysis, clientResponse, sourceTurns },
    onProgress,
  );
}
