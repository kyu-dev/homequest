UPDATE `members` SET `mascot` = CASE (
	SELECT count(*) FROM `members` AS `earlier`
	WHERE `earlier`.`household_id` = `members`.`household_id`
	AND (`earlier`.`created_at` < `members`.`created_at` OR (`earlier`.`created_at` = `members`.`created_at` AND `earlier`.`rowid` < `members`.`rowid`))
) % 5
	WHEN 0 THEN 'mousse'
	WHEN 1 THEN 'piou'
	WHEN 2 THEN 'tison'
	WHEN 3 THEN 'bzou'
	ELSE 'octave'
END;
