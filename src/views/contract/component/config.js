export const dataType = {
  Boolean: 'Boolean',
  'List<Boolean>': 'List<Boolean>',
  Integer: 'Integer',
  'List<Integer>': 'List<Integer>',
  Float: 'Float',
  'List<Float>': 'List<Float>',
  String: 'String',
  'List<String>': 'List<String>',
  Map: 'Map',
  'List<Map>': 'List<Map>',
}
export const treeData = [
  {
    title: 'eventPoint',
    value: 'eventPoint',
    type: 'string',
  },
  {
    title: 'uid',
    value: 'uid',
    type: 'string',
  },
  {
    title: 'extension',
    value: 'extension',
    type: 'map',
    children: [
      {
        title: 'activityId',
        value: 'activityId',
        type: 'string',
      },
      {
        title: 'activityName',
        value: 'activityName',
      },
      {
        title: 'invokeid',
        value: 'invokeid',
        type: 'string',
      },
    ],
  },
]

// //直接映射、常量映射
// mappingConfig:{
//   mappingType:"changliangyingshe",
//   value:{
//     mapValue:"111111"
//   }
// }

// //枚举映射
// mappingConfig:{
//   mappingType:"meijuyingshe",
//   value:{
//     mapValue:"111111",
//     mapKey:[{"enumValue":"111","showValue":"001"},{"enumValue":"222","showValue":"002"}]
//   }
// }

// //出参
// mappingConfig:{
//   mappingType:"yudingyiingshe",
//   value:{
//     mapValue:"risklabel",
//     enumType:"func",
//     enumValue:"11133456666"
//   }
// }