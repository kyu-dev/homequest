export function tapFeedback() {
	navigator.vibrate?.(15);
}

export function successFeedback() {
	navigator.vibrate?.([20, 40, 20]);
}
