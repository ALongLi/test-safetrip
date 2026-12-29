import { useEffect, useRef, useState } from 'react'

import { List } from 'antd'

import './index.scss'
// -- Monaco Editor Imports --
import * as monaco from 'csr!monaco-editor'
// import * as monaco from 'csr!monaco-editor/esm/vs/editor/editor.api'

import useUpdate from './hooks/useUpdate'
import { isEnUS } from '@/util'

// import styles from 'monaco-editor/min/vs/editor/editor.main.css'
// import 'monaco-editor/min/vs/editor/editor.main.css'
// import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
// import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
// import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker'
// import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker'
// import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'

// self.MonacoEnvironment = {
//   getWorker(_, label) {
//     if (label === 'json') {
//       return new jsonWorker()
//     }
//     if (label === 'css' || label === 'scss' || label === 'less') {
//       return new cssWorker()
//     }
//     if (label === 'html' || label === 'handlebars' || label === 'razor') {
//       return new htmlWorker()
//     }
//     if (label === 'typescript' || label === 'javascript') {
//       return new tsWorker()
//     }
//     return new editorWorker()
//   },
// }

// 编辑器的选项
const defaultOption = {
  automaticLayout: true, // 自适应布局
  scrollBeyondLastLine: true, // 取消代码后面空白
  // fixedOverflowWidgets: true, // 超出编辑器大小的使用fixed属性显示
  language: 'java',
  selectOnLineNumbers: true,
  roundedSelection: false,
  readOnly: false,
  cursorStyle: 'line',
  fixedOverflowWidgets: false, // 超出编辑器大小的使用fixed属性显示
  theme: 'vs-light',
  wordWrap: true, //折行展示
  minimap: {
    enabled: false, // 小地图
  },
}

export default function CodeEditor(props) {
  const [isEditorReady, setIsEditorReady] = useState(false)

  const [editor, setEditor] = useState(null)
  const { style, className } = props
  const editor_ref = useRef(null)
  const { options, value } = props
  const mergeOptions = Object.assign({}, defaultOption, options)
  const editorDidMount = (editor) => {
    editor.onDidChangeModelContent((event) => {
      props?.onChange(editor.getValue(), event)
    })
    props.editorDidMount && props?.editorDidMount(editor, monaco)
  }
  useEffect(() => {
    editor?.dispose()
    const editorInstance = monaco.editor.create(
      editor_ref.current,
      {
        value,
        ...mergeOptions,
      }
      // {
      //   storageService: {
      //     /* eslint-disable */
      //     get() {},
      //     remove() {},
      //     getBoolean(key) {
      //       return true
      //     },
      //     getNumber(key) {
      //       return 0
      //     },
      //     store() {},
      //     onWillSaveState() {},
      //     onDidChangeStorage() {},
      //     /* eslint-enable */
      //   },
      // }
    )

    setEditor(editorInstance)

    // console.log(editorInstance.getActions())
    // console.log(editorInstance)
    editorDidMount(editorInstance)
    setIsEditorReady(true)

    return () => {
      editor_ref.current = null
      editor?.dispose()
      console.log('卸载')
    }
  }, [])


  useUpdate(
    () => {
      if (value !== editor.getValue()) {
        editor.executeEdits('', [
          {
            range: editor.getModel().getFullModelRange(),
            text: value,
            forceMoveMarkers: true,
          },
        ])
        editor.pushUndoStop()
      }
    },
    [value],
    isEditorReady
  )
  const changeInsert = (val) => {
    if (editor) {
      let selection = editor.getSelection()
      editor.executeEdits(null, [
        {
          range: selection,
          text: `@{${val}}` || `${Math.random()}\n`,
          forceMoveMarkers: true,
        },
      ])
    }
  }

  return (
    <>
      <div className={'monaco_editor_container border' + className} style={style}>
        <div id="monaco_editor" style={{ flex: 1 }} ref={editor_ref}></div>

        {props.listSource && (
          <div className="side_container">
            <List
              size="small"
              dataSource={props.listSource}
              renderItem={(item) => (
                <List.Item
                  actions={[
                    <a
                      key="list-insert"
                      onClick={() => {
                        changeInsert(item.field)
                      }}>
                      {isEnUS ? 'insert' : '插入'}
                    </a>,
                  ]}>
                  {item.field}
                </List.Item>
              )}
            />
          </div>
        )}
      </div>
    </>
  )
}
