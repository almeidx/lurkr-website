// Polyfills for the APIs the dashboard calls that phones and browsers of the last few years don't have. Each import
// patches the global only when the native implementation is missing or broken. Calling another such API from code
// that runs in the browser means importing its polyfill here.

import "core-js/actual/array/to-sorted";
import "core-js/actual/map/get-or-insert";
import "core-js/actual/map/get-or-insert-computed";
