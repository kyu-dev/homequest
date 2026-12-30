UPDATE `tasks` SET `points` = CASE
	WHEN `points` < 7.5 THEN 5
	WHEN `points` < 15 THEN 10
	WHEN `points` < 25 THEN 20
	ELSE 30
END;
