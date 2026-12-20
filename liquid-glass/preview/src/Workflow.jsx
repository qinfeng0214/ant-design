import { useState } from 'react';
import { Button, DatePicker, Drawer, Form, Input, Modal, Segmented, Select, Steps, Tag, theme } from 'antd';
import { EditOutlined, InfoCircleOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';

const TYPES = [['feature', '功能发布'], ['content', '内容更新'], ['hotfix', '紧急修复']].map(([value, label]) => ({ value, label }));
const OWNERS = [['chen', '陈默 · 品牌设计'], ['wang', '王敏 · 内容运营'], ['li', '李衡 · 前端工程']].map(([value, label]) => ({ value, label }));
const DEFAULTS = {
  name: 'Q3 品牌视觉发布',
  type: 'feature',
  owner: 'chen',
  range: [dayjs().add(3, 'day'), dayjs().add(9, 'day')],
  priority: 'normal',
  note: '',
};
const labelOf = (list, value) => list.find((x) => x.value === value)?.label ?? '—';
const rangeText = (range) =>
  range?.length === 2 ? `${range[0].format('MM月DD日')} – ${range[1].format('MM月DD日')}` : '—';

export default function Workflow() {
  const { token } = theme.useToken();
  const [form] = Form.useForm();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState(DEFAULTS);
  const [draft, setDraft] = useState(DEFAULTS);
  const [savedAt, setSavedAt] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const cap = { fontSize: 12, color: token.colorTextTertiary, lineHeight: '18px' };
  const hair = { borderTop: `1px solid ${token.colorBorderSecondary}` };
  const grid = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px 26px' };
  const cell = (label, value) => (
    <div key={label}>
      <div style={{ ...cap, marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 13, lineHeight: '20px', fontWeight: 500 }}>{value}</div>
    </div>
  );
  const rows = [
    ['变更类型', labelOf(TYPES, saved.type)],
    ['负责人', labelOf(OWNERS, saved.owner)],
    ['生效时间', rangeText(saved.range)],
    ['优先级', saved.priority === 'urgent' ? '加急' : '常规'],
    ['审批人', '周岚 · 设计负责人'],
    ['最近更新', savedAt ? savedAt.format('MM-DD HH:mm') : '尚未保存'],
  ];
  const openDrawer = () => {
    form.setFieldsValue(saved);
    setOpen(true);
  };
  const saveDraft = async () => {
    try {
      await form.validateFields(['name']);
      setSaved({ ...saved, ...form.getFieldsValue(true) });
      setSavedAt(dayjs());
      setSubmitted(false);
      setOpen(false);
    } catch {
      // 名称未填写时保留抽屉，由表单就地提示
    }
  };
  const submit = async () => {
    let values;
    try {
      values = await form.validateFields();
    } catch {
      return;
    }
    setDraft(values);
    setConfirm(true);
  };
  const confirmSubmit = () => {
    setSaved(draft);
    setSavedAt(dayjs());
    setSubmitted(true);
    setConfirm(false);
    setOpen(false);
  };

  return (
    <section style={{ maxWidth: 860, width: '100%', margin: '0 auto', boxSizing: 'border-box' }}>
      <div style={{ background: token.colorBgContainer, border: `1px solid ${token.colorBorderSecondary}`, borderRadius: 14, padding: '20px 22px', color: token.colorText }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <div style={{ ...cap, marginBottom: 2 }}>发布审批流程</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 16, fontWeight: 600 }}>{saved.name}</span>
              <Tag color={submitted ? 'processing' : 'default'} style={{ marginInlineEnd: 0 }}>
                {submitted ? '待审批' : '草稿'}
              </Tag>
            </div>
          </div>
          <Button type="primary" icon={<EditOutlined />} data-testid="workflow-open" onClick={openDrawer}>
            编辑流程
          </Button>
        </div>
        <Steps
          size="small"
          current={submitted ? 1 : 0}
          items={[{ title: '配置' }, { title: '审批' }, { title: '生效' }]}
          style={{ margin: '16px 0 4px' }}
        />
        <div style={{ ...grid, ...hair, paddingTop: 14, marginTop: 12 }}>{rows.map(([k, v]) => cell(k, v))}</div>
        <div style={{ ...hair, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', paddingTop: 12, marginTop: 12 }}>
          <span style={{ ...cap, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <InfoCircleOutlined />
            提交后配置将锁定，审批通过后自动生效。
          </span>
          {submitted && <span style={cap}>已提交 {savedAt?.format('HH:mm')} · 等待周岚审批</span>}
        </div>
      </div>

      <Drawer
        title="编辑发布流程"
        width="min(520px, 94vw)"
        open={open}
        forceRender
        onClose={() => setOpen(false)}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button type="text" onClick={() => setOpen(false)}>取消</Button>
            <Button onClick={saveDraft}>保存草稿</Button>
            <Button type="primary" onClick={submit}>提交审批</Button>
          </div>
        }
      >
        <p style={{ ...cap, marginTop: 0, marginBottom: 18 }}>填写变更信息，提交后由设计负责人审批；生效时间最长 14 天。</p>
        <Form form={form} layout="vertical" initialValues={DEFAULTS} requiredMark="optional">
          <Form.Item name="name" label="流程名称" rules={[{ required: true, whitespace: true, message: '请填写流程名称' }, { max: 24, message: '名称不超过 24 个字符' }]}>
            <Input placeholder="例如：Q3 品牌视觉发布" maxLength={24} />
          </Form.Item>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}>
            <Form.Item name="type" label="变更类型" rules={[{ required: true, message: '请选择变更类型' }]}>
              <Select options={TYPES} placeholder="请选择" />
            </Form.Item>
            <Form.Item name="owner" label="负责人" rules={[{ required: true, message: '请选择负责人' }]}>
              <Select options={OWNERS} placeholder="请选择" />
            </Form.Item>
          </div>
          <Form.Item
            name="range"
            label="生效时间"
            rules={[
              { required: true, message: '请选择生效时间' },
              {
                validator: (_, value) =>
                  !value?.[1] || value[1].diff(value[0], 'day') <= 14
                    ? Promise.resolve()
                    : Promise.reject(new Error('生效区间不能超过 14 天')),
              },
            ]}
          >
            <DatePicker.RangePicker
              style={{ width: '100%' }}
              format="YYYY-MM-DD"
              placeholder={['开始日期', '结束日期']}
              disabledDate={(current) => current && current.isBefore(dayjs().startOf('day'))}
            />
          </Form.Item>
          <Form.Item name="priority" label="优先级">
            <Segmented options={[{ label: '常规', value: 'normal' }, { label: '加急', value: 'urgent' }]} />
          </Form.Item>
          <Form.Item name="note" label="变更说明" rules={[{ required: true, whitespace: true, min: 8, message: '请用至少 8 个字说明变更内容' }]}>
            <Input.TextArea rows={3} placeholder="说明本次变更的范围与影响" maxLength={120} />
          </Form.Item>
        </Form>
      </Drawer>

      <Modal
        title="确认提交审批"
        width={420}
        open={confirm}
        centered
        zIndex={1200}
        maskClosable={false}
        onCancel={() => setConfirm(false)}
        footer={
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button onClick={() => setConfirm(false)}>返回修改</Button>
            <Button type="primary" onClick={confirmSubmit}>确认提交</Button>
          </div>
        }
      >
        <div style={{ ...grid, gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px 20px', margin: '4px 0 14px' }}>
          {[
            ['流程名称', draft.name],
            ['变更类型', labelOf(TYPES, draft.type)],
            ['负责人', labelOf(OWNERS, draft.owner)],
            ['生效时间', rangeText(draft.range)],
            ['优先级', draft.priority === 'urgent' ? '加急' : '常规'],
          ].map(([k, v]) => cell(k, v))}
        </div>
        <p style={{ ...cap, margin: 0 }}>提交后将锁定当前配置，审批人可退回修改。</p>
      </Modal>
    </section>
  );
}
