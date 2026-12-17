import {ArrowLeft} from 'lucide-react'
import {Button} from './ui/button'
import {t} from '../i18n.js'

export function Secondary({kind,onBack,sidebar,children,paused=false}){
  return <div className={'shell secondary '+kind} inert={paused}>
    <aside className="sectionRail">
      <Button variant="ghost" className="backToApp" onClick={onBack}>
        <ArrowLeft size={17}/><span>{t('backToApp')}</span>
      </Button>
      {sidebar}
    </aside>
    <main className="surface secondaryMain" data-ui-scroll-container="">
      {children}
    </main>
  </div>
}
