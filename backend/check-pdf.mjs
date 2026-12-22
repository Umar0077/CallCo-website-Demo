// This worker only examines the upload. It never renders or executes the document.
import { parentPort, workerData } from 'node:worker_threads'
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFStream } from 'pdf-lib'

const forbidden = new Set([
  'AA',
  'JavaScript',
  'JS',
  'Launch',
  'EmbeddedFile',
  'EmbeddedFiles',
  'FileAttachment',
  'RichMedia',
  'Movie',
  'Sound',
  'GoToR',
  'GoToE',
  'SubmitForm',
  'ImportData',
  'XFA',
])

function unsafe(object) {
  if (object instanceof PDFName) return forbidden.has(object.decodeText())
  if (object instanceof PDFStream) return unsafe(object.dict)
  if (object instanceof PDFArray) return object.asArray().some(unsafe)
  if (object instanceof PDFDict)
    return object.entries().some(([key, value]) => unsafe(key) || unsafe(value))
  // Indirect references are inspected by enumerating their targets once, avoiding cycles.
  return false
}

try {
  const doc = await PDFDocument.load(workerData, { throwOnInvalidObject: true, updateMetadata: false })
  const pages = doc.getPages()
  parentPort.postMessage(
    !doc.isEncrypted &&
      pages.length > 0 &&
      !doc.context.enumerateIndirectObjects().some(([, obj]) => unsafe(obj)),
  )
} catch {
  parentPort.postMessage(false)
}
