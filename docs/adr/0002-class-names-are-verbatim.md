# Class names are preserved exactly as typed

Users type a Qualified Class Name and expect the generated C++ identifier to match it. We do not re-case or normalize it; the Naming Style setting only decides the File Base Name (leave it as typed, or lowercase it). Silent renaming would surprise users and make the mapping between input and generated symbol unpredictable, so invalid C++ identifiers are rejected at the input box instead. Consequence: the file name style cannot "fix" a sloppy class name, and PascalCase is a convention the user must follow, not a transformation the tool performs.
