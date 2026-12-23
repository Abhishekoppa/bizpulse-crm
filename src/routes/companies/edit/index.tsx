import React from "react";
import { useNavigate, useParams } from "react-router";

import { ArrowLeftOutlined } from "@ant-design/icons";
import { Button, Col, Row, Space } from "antd";

import { CompanyContactsTable } from "./contacts-table";
import { CompanyForm } from "./form";

export const CompanyEditPage: React.FC = () => {
  const { id = "" } = useParams();
  const navigate = useNavigate();

  return (
    <div className="page-container">
      <Space style={{ marginBottom: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate("/companies")}
          style={{ borderRadius: 10 }}
        >
          Back to Companies
        </Button>
      </Space>

      <Row gutter={[20, 20]}>
        <Col xs={24} xl={12}>
          <CompanyForm companyId={id} />
        </Col>
        <Col xs={24} xl={12}>
          <CompanyContactsTable companyId={id} />
        </Col>
      </Row>
    </div>
  );
};
