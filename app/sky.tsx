import {memo} from 'react'
import {skyAt} from '../lib/sky'
import './sky.css'

export const Sky=memo(function Sky({time,code,description,cyclone}:{time:string,code:string,description:string,cyclone:boolean}){
 const {phase,sky}=skyAt(time,code,description,cyclone)
 return <div aria-hidden="true" className={'sky '+phase+' '+sky}/>
})
