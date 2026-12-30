export function calculatePrecision(corrects: number, errors: number): string {
    const attempts = corrects + errors;

    return (attempts > 0
        ? 100 * corrects / attempts
        : 0).toFixed(2);
}
