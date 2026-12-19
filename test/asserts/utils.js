"use strict";

// These tests only run in Node
var utils = require("../../lib/utils");

QUnit.module("utils");

QUnit.test("Paths are resolved correctly", function (assert) {
    // Backslashes can be part of filenames
    assert.strictEqual(utils.resolve("root\\a\\b"), "root\\a\\b");
    assert.strictEqual(utils.resolve("root/a/b"), "root/a/b");
    assert.strictEqual(utils.resolve("root/a/.."), "root");
    assert.strictEqual(utils.resolve("root/a/../b"), "root/b");
    assert.strictEqual(utils.resolve("root/a/./b"), "root/a/b");
    assert.strictEqual(utils.resolve("root/../../../"), "");
    assert.strictEqual(utils.resolve("////"), "/");
    assert.strictEqual(utils.resolve("/a/b/c"), "/a/b/c");
    assert.strictEqual(utils.resolve("a/b/c/"), "a/b/c/");
    assert.strictEqual(utils.resolve("../../../../../a"), "a");
    assert.strictEqual(utils.resolve("../app.js"), "app.js");
});

QUnit.test("Entry names are sanitized against zip slip", function (assert) {
    // Windows separators
    assert.strictEqual(utils.sanitizeEntryName("..\\..\\evil.txt"), "evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("a\\..\\..\\b"), "b");
    assert.strictEqual(utils.sanitizeEntryName("a/b\\..\\..\\..\\c"), "c");
    assert.strictEqual(utils.sanitizeEntryName("..\\"), "");
    assert.strictEqual(utils.sanitizeEntryName("./\\evil.txt"), "evil.txt");
    // absolute paths
    assert.strictEqual(utils.sanitizeEntryName("/abs/evil.txt"), "abs/evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("//abs/../../evil.txt"), "evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("\\abs\\evil.txt"), "abs/evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("\\\\server\\share\\evil.txt"), "server/share/evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("\\\\?\\C:\\evil.txt"), "?/C:/evil.txt");
    // Windows drives
    assert.strictEqual(utils.sanitizeEntryName("C:\\x\\y.txt"), "x/y.txt");
    assert.strictEqual(utils.sanitizeEntryName("c:/x/y.txt"), "x/y.txt");
    assert.strictEqual(utils.sanitizeEntryName("C:..\\evil.txt"), "evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("/C:/evil.txt"), "evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("./C:../evil.txt"), "evil.txt");
    assert.strictEqual(utils.sanitizeEntryName("C:C:\\evil.txt"), "evil.txt");
    // folders keep their trailing slash
    assert.strictEqual(utils.sanitizeEntryName("\\a\\b\\"), "a/b/");
    assert.strictEqual(utils.sanitizeEntryName("..\\a\\b\\"), "a/b/");
    assert.strictEqual(utils.sanitizeEntryName("/a/b/"), "a/b/");
    // safe names are kept, backslashes can be part of filenames
    assert.strictEqual(utils.sanitizeEntryName("Hello.txt"), "Hello.txt");
    assert.strictEqual(utils.sanitizeEntryName("a/b/c.txt"), "a/b/c.txt");
    assert.strictEqual(utils.sanitizeEntryName("a/b/c/"), "a/b/c/");
    assert.strictEqual(utils.sanitizeEntryName("Hel\\lo.txt"), "Hel\\lo.txt");
    assert.strictEqual(utils.sanitizeEntryName("root\\a\\b"), "root\\a\\b");
    assert.strictEqual(utils.sanitizeEntryName("a\\b\\"), "a\\b\\");
    assert.strictEqual(utils.sanitizeEntryName("...\\x"), "...\\x");
    assert.strictEqual(utils.sanitizeEntryName("ab:c.txt"), "ab:c.txt");
    // same results as resolve for "/" separated names
    assert.strictEqual(utils.sanitizeEntryName("root/a/../b"), "root/b");
    assert.strictEqual(utils.sanitizeEntryName("root/a/./b"), "root/a/b");
    assert.strictEqual(utils.sanitizeEntryName("../../../../../a"), "a");
    assert.strictEqual(utils.sanitizeEntryName("../app.js"), "app.js");
    assert.strictEqual(utils.sanitizeEntryName(""), "");
});

QUnit.test("Sanitized entry names never escape the extraction folder", function (assert) {
    var names = [
        "..\\..\\evil.txt", "/abs/evil.txt", "C:\\x\\y.txt", "a\\..\\..\\b",
        "\\\\server\\share\\evil.txt", "C:..\\evil.txt", "/C:/evil.txt", "./C:../evil.txt",
        "./\\evil.txt", "..\\", "a/./../..\\.\\..\\b/", "Hel\\lo.txt", "a/b/c.txt"
    ];
    for (var i = 0; i < names.length; i++) {
        var sanitized = utils.sanitizeEntryName(names[i]);
        var parts = sanitized.split(/[\\/]/);
        assert.ok(!/^[\\/]/.test(sanitized), JSON.stringify(names[i]) + " is not absolute");
        assert.ok(!/^[a-zA-Z]:/.test(sanitized), JSON.stringify(names[i]) + " has no drive");
        assert.strictEqual(parts.indexOf(".."), -1, JSON.stringify(names[i]) + " has no .. component");
        assert.strictEqual(parts.indexOf("."), -1, JSON.stringify(names[i]) + " has no . component");
    }
});
