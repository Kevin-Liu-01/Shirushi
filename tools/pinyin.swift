// Reads one character a line from stdin and prints "character<TAB>pinyin", from the Han to
// Latin transform macOS ships with ICU. tools/pinyin.ts runs it.
import Foundation

while let line = readLine() {
  let ch = line.trimmingCharacters(in: .whitespaces)
  if ch.isEmpty { continue }
  print("\(ch)\t\(ch.applyingTransform(.mandarinToLatin, reverse: false) ?? "")")
}
