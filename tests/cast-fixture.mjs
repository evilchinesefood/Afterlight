// Use the real production vertex streams in CPU-side rig and contact tests.
import {readFileSync} from 'node:fs'
import {unpackCast} from '../src/character-library.js'
unpackCast(readFileSync(new URL('../public/actors/cast.bin',import.meta.url)))
