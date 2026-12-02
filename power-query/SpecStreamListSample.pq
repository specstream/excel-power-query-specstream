// The 10 newest rows of a SpecStream public data list. No key needed.
// Excel: Data > Get Data > From Other Sources > Blank Query > Advanced Editor, paste, and change Page.
// Every column is text, so ZIP codes, SEC CIKs and entity numbers keep their leading zeros.
let
    Page = "/data/bank-failures",
    Reply = Json.Document(
        Web.Contents(
            "https://api.specstream.ai",
            [RelativePath = "v1/data/lists/sample", Query = [page = Page]]
        )
    ),
    Columns = Reply[columns],
    Rows = Table.FromRecords(Reply[rows], Columns, MissingField.UseNull),
    AsText = Table.TransformColumnTypes(Rows, List.Transform(Columns, each {_, type text})),
    Filled = Table.ReplaceValue(AsText, null, "", Replacer.ReplaceValue, Columns)
in
    Filled
