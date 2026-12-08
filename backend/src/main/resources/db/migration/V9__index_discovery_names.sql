SET @discovery_previous_stopwords = @@SESSION.innodb_ft_enable_stopword;
SET SESSION innodb_ft_enable_stopword = OFF;

ALTER TABLE destinations
    ADD COLUMN discovery_requires_scan BOOLEAN GENERATED ALWAYS AS
        (REGEXP_LIKE(LOWER(CONCAT_WS(' ', name, name_en)), '[^ -~àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]', 'c')) STORED,
    ADD INDEX idx_discovery_requires_scan (discovery_requires_scan, id),
    ADD FULLTEXT INDEX ft_discovery_names (name, name_en) WITH PARSER ngram;

SET SESSION innodb_ft_enable_stopword = @discovery_previous_stopwords;
