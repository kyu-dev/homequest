export async function tapFeedback() {
	navigator.vibrate?.(15);
}

export async function successFeedback() {
	navigator.vibrate?.([20, 40, 20]);
}
