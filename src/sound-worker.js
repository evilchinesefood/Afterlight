import {synthesize} from './synthesis.js'

const bank=synthesize()
const samples=[...Object.values(bank.clips),...bank.environment.values()]
self.postMessage(bank,samples.map(data=>data.buffer))
