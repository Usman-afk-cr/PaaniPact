import { useCallback, useState } from 'react';

/**
 * Wraps the browser Geolocation API.
 *
 * Privacy: the browser permission prompt is only triggered when `request()` is called
 * (e.g. the user clicks "Use my location") – never automatically on page load.
 *
 * status: 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable' | 'error'
 */
export function useGeolocation() {
  const [state, setState] = useState({ position: null, status: 'idle', error: null });

  const request = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setState({ position: null, status: 'unavailable', error: 'Your browser does not support location services.' });
      return;
    }

    setState((prev) => ({ ...prev, status: 'locating', error: null }));

    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setState({
          position: { lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy },
          status: 'granted',
          error: null,
        }),
      (err) => {
        const denied = err.code === err.PERMISSION_DENIED;
        setState({
          position: null,
          status: denied ? 'denied' : 'error',
          error: denied
            ? 'Location permission was denied. You can choose your area manually instead.'
            : 'We could not detect your location. Please choose your area manually.',
        });
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }, []);

  return { ...state, request };
}
