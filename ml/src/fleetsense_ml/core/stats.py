"""Statistical comparison of submodels on their CV fold scores."""

from scipy.stats import friedmanchisquare


def friedman_test(fold_scores: dict[str, list[float]]) -> dict[str, float]:
    """Friedman test across submodels on matched CV fold MAEs.

    Needs >= 3 submodels and identical fold counts. Returns statistic + p-value;
    a small p-value means the submodels do not all perform the same.
    """
    names = list(fold_scores)
    if len(names) < 3:
        return {"statistic": float("nan"), "p_value": float("nan")}
    lengths = {len(v) for v in fold_scores.values()}
    if len(lengths) != 1:
        raise ValueError("all submodels must have the same number of folds")
    stat, p = friedmanchisquare(*[fold_scores[n] for n in names])
    return {"statistic": float(stat), "p_value": float(p)}
