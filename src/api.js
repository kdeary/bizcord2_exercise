export const apiRequest = async (endpoint, options = {}, context) => {
  const { serverUrl, token, logout, showError } = context;

  if (!serverUrl) {
    showError("No server URL configured");
    throw new Error("No server URL configured");
  }

  const url = `${serverUrl}${endpoint}`;
  
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers
    });

    if (response.status === 401 && token) {
      logout();
      showError("Session expired. Please log in again.");
      throw new Error("Unauthorized");
    }

    if (!response.ok) {
      // Try to parse error message from json
      let errorMsg = `HTTP Error: ${response.status}`;
      try {
        const data = await response.json();
        if (data && data.message) errorMsg = data.message;
      } catch (e) {
        // Not a JSON error response, ignore
      }
      showError(`API Error: ${errorMsg}`);
      throw new Error(errorMsg);
    }

    return await response.json();
  } catch (error) {
    // If it's a TypeError (e.g. Failed to fetch), network is likely down or CORS issue
    if (error.name === 'TypeError') {
      showError(`Network/CORS Error: Could not connect to ${url}`);
    } else if (error.message !== "Unauthorized") {
       // Only show error if we haven't already shown it specifically above
       if (!error.message.startsWith("API Error:")) {
           showError(`Error: ${error.message}`);
       }
    }
    throw error;
  }
};
