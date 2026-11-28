export const SAVE_KEY='gahyeon-safety-progress-v1';
export class SafetyGame extends EventTarget{
 constructor(missions,storage){super();this.missions=missions;this.storage=storage;this.storageAvailable=!!storage;this.completed=[];try{const saved=JSON.parse(storage?.getItem(SAVE_KEY)||'null');if(saved?.version===1&&Array.isArray(saved.completed)){for(const m of missions){if(saved.completed.includes(m.id))this.completed.push(m.id);else break;}}}catch{this.storageAvailable=false;}this.index=Math.min(this.completed.length,missions.length-1);this.phase='intro';this.resetStage();}
 get mission(){return this.missions[this.index]}
 get step(){return this.mission.steps[this.stageIndex]}
 resetStage(){this.stageIndex=0;this.elapsed=0;this.selected=new Set();this.looked=new Set();this.protected=false;this.feedback='';this.movement=0;this.previousPosition=null;}
 snapshot(){return {phase:this.phase,index:this.index,missionId:this.mission.id,stageIndex:this.stageIndex,stepType:this.step?.type,completed:[...this.completed],badges:this.completed.length,elapsed:this.elapsed,selected:[...this.selected],looked:[...this.looked],protected:this.protected,feedback:this.feedback,storageAvailable:this.storageAvailable}}
 emit(){this.dispatchEvent(new Event('change'));}
 save(){try{this.storage?.setItem(SAVE_KEY,JSON.stringify({version:1,completed:this.completed}));}catch{this.storageAvailable=false;}}
 start(){this.phase=this.completed.length===this.missions.length?'finished':'travel';this.emit();}
 visit(index){if(index<0||index>=this.missions.length||index>this.completed.length)return false;this.index=index;this.phase='travel';this.resetStage();this.emit();return true;}
 interact(distance){if(this.phase!=='travel'||distance>10)return false;this.phase='challenge';this.resetStage();this.emit();return true;}
 advance(){if(this.phase!=='challenge')return;this.stageIndex++;this.elapsed=0;this.selected.clear();this.looked.clear();this.protected=false;this.feedback='';this.movement=0;this.previousPosition=null;if(this.stageIndex>=this.mission.steps.length){if(!this.completed.includes(this.mission.id)){this.completed.push(this.mission.id);this.save();}this.phase=this.completed.length===this.missions.length?'finished':'success';}this.emit();}
 answer(id){if(this.phase!=='challenge'||this.step.type!=='choice')return false;if(id!==this.step.answer){this.feedback=this.step.tip;this.emit();return false;}this.advance();return true;}
 select(id){if(this.phase!=='challenge'||this.step.type!=='select'||!this.step.options.some(o=>o.id===id))return;this.selected.has(id)?this.selected.delete(id):this.selected.add(id);this.feedback='';this.emit();}
 submit(){if(this.phase!=='challenge'||this.step.type!=='select')return false;const correct=this.step.answers;if(this.selected.size!==correct.length||!correct.every(id=>this.selected.has(id))){this.feedback=this.step.tip;this.emit();return false;}this.advance();return true;}
 look(direction){if(this.phase!=='challenge'||this.step.type!=='look'||!['left','right'].includes(direction))return;this.looked.add(direction);this.emit();}
 confirmLook(){if(this.phase==='challenge'&&this.step.type==='look'&&this.looked.size===2){this.advance();return true;}return false;}
 protect(){if(this.phase==='challenge'&&this.step.type==='hold'&&this.step.action==='protect'){this.protected=true;this.emit();}}
 next(){if(this.phase!=='success')return false;return this.visit(Math.min(this.completed.length,this.missions.length-1));}
 tick(dt,{speed=0,distanceToMission=0,distanceToGoal=Infinity,position=[0,0],paused=false}={}){if(this.phase!=='challenge'||paused)return;const s=this.step;if(['hold','wait'].includes(s.type)){if(speed<.1&&distanceToMission<12&&(!s.action||this.protected))this.elapsed+=dt;else this.elapsed=0;if(this.elapsed>=s.seconds)this.advance();}
 if(s.type==='move'){if(this.previousPosition)this.movement+=Math.hypot(position[0]-this.previousPosition[0],position[1]-this.previousPosition[1]);this.previousPosition=[...position];if(distanceToGoal<1.6&&this.movement>2)this.advance();}}
 reset(){this.completed=[];this.index=0;this.phase='travel';this.resetStage();this.save();this.emit();}
}
